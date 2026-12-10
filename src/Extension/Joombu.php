<?php
/**
 * JoomGallery Editor Button Plugin 'JoomBu'
 *
 * @copyright  2011 - 2026 JoomGallery::ProjectTeam
 * @license    GNU General Public License version 2 or later
 */

namespace Joomgallery\Plugin\EditorsXtd\Joombu\Extension;

\defined('_JEXEC') or die;

use Joomla\CMS\Editor\Button\Button;
use Joomla\CMS\Language\Text;
use Joomla\CMS\Plugin\CMSPlugin;
use Joomla\CMS\Session\Session;
use Joomla\Event\SubscriberInterface;
use Joomla\CMS\Event\Editor\EditorButtonsSetupEvent;
use Joomla\CMS\Event\Plugin\AjaxEvent;

/**
 * Editor button to insert JoomGallery images into content.
 */
final class Joombu extends CMSPlugin implements SubscriberInterface
{
    protected $autoloadLanguage = true;

    public static function getSubscribedEvents(): array
    {
        return [
            'onEditorButtonsSetup' => 'onEditorButtonsSetup',
            'onAjaxJoombu'         => 'onAjaxJoombu',
        ];
    }

    /**
     * Registers the button.
     */
    public function onEditorButtonsSetup(EditorButtonsSetupEvent $event): void
    {
        if (\in_array($this->_name, $event->getDisabledButtons())) {
            return;
        }

        $app = $this->getApplication();

        if (!$app->getIdentity()->id) {
            return;
        }

        $token = Session::getFormToken();
        $wa    = $app->getDocument()->getWebAssetManager();

        $wa->registerAndUseScript('plg_editors-xtd_joombu', 'plg_editors-xtd_joombu/joombu.js', ['version' => 'auto'], ['type' => 'module'], ['core', 'joomla.dialog', 'editor-api']);

        $app->getDocument()->addScriptOptions('plg_editors-xtd_joombu', [
            'modal' => 'index.php?option=com_joomgallery&view=images&layout=modal&tmpl=component&required=1&list[fullordering]=a.id+DESC&list[limit]=20&filter[published]=1',
            'ajax'  => 'index.php?option=com_ajax&plugin=joombu&group=editors-xtd&format=json&' . $token . '=1',
            'title' => Text::_('PLG_JOOMBU_LABEL'),
            'upload'   => $app->isClient('administrator') ? 'index.php?option=com_joomgallery&view=image&layout=upload&tmpl=component' : '',
            'category' => $app->isClient('administrator') ? 'index.php?option=com_joomgallery&task=category.add&tmpl=component' : '',
            'text'     => [
                'images'   => Text::_('PLG_JOOMBU_IMAGES'),
                'upload'   => Text::_('PLG_JOOMBU_UPLOAD'),
                'category' => Text::_('PLG_JOOMBU_NEW_CATEGORY'),
            ],
        ]);

        $button = new Button(
            $this->_name,
            [
                'action'  => 'joombu',
                'text'    => Text::_('PLG_JOOMBU_LABEL'),
                'icon'    => 'pictures',
                'name'    => $this->_type . '_' . $this->_name,
            ]
        );

        $event->getButtonsRegistry()->add($button);
    }

    /**
     * com_ajax handler: returns the URL of an image of the given type.
     */
    public function onAjaxJoombu(AjaxEvent $event): void
    {
        $app = $this->getApplication();

        if (!Session::checkToken('get') || !$app->getIdentity()->id) {
            $event->addResult(['error' => 'Access denied']);

            return;
        }

        $id   = $app->getInput()->getInt('id');
        $type = $app->getInput()->getCmd('type', 'detail');

        try {
            $url = \Joomgallery\Component\Joomgallery\Administrator\Helper\JoomHelper::getImg($id, $type, true, true);
        } catch (\Throwable $e) {
            $event->addResult(['error' => $e->getMessage()]);

            return;
        }

        $event->addResult(['url' => $url]);
    }
}
